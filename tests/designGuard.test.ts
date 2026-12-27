// Design-system guard (docs/design/DESIGN_SYSTEM.md §7). Scans app/ and src/
// so the rules stay true after the rollout. Each rule names its escape hatch;
// use it only with a reason in the comment.
import { describe, expect, it } from "@jest/globals";
import fs from "fs";
import path from "path";
import ts from "typescript";

import {
  ICON_SLOP,
  ICON_TARGET,
  LINK_SLOP,
  LINK_TARGET,
  ROW_TARGET,
} from "@/components/ui/Pressable";
import { touchTarget } from "@/theme";

const ROOT = path.resolve(__dirname, "..");

function files(dir: string): string[] {
  const out: string[] = [];
  for (const e of fs.readdirSync(path.join(ROOT, dir), {
    withFileTypes: true,
  })) {
    const rel = path.posix.join(dir, e.name);
    if (e.isDirectory()) out.push(...files(rel));
    else if (/\.(tsx?|jsx?)$/.test(e.name)) out.push(rel);
  }
  return out;
}

const SOURCES = [...files("app"), ...files("src")];

type Hit = { file: string; line: number; text: string };

/** Lines of code (comment-only lines skipped). */
function scan(
  test: (line: string, prev: string[], file: string) => boolean,
  only: (file: string) => boolean = () => true,
): Hit[] {
  const hits: Hit[] = [];
  for (const file of SOURCES.filter(only)) {
    const lines = fs.readFileSync(path.join(ROOT, file), "utf8").split(/\r?\n/);
    lines.forEach((line, i) => {
      const t = line.trim();
      if (t.startsWith("//") || t.startsWith("*") || t.startsWith("/*")) return;
      if (test(line, lines.slice(Math.max(0, i - 2), i), file)) {
        hits.push({ file, line: i + 1, text: t.slice(0, 100) });
      }
    });
  }
  return hits;
}

const fmt = (hits: Hit[]) => hits.map((h) => `${h.file}:${h.line}  ${h.text}`);
const inUi = (f: string) => f.startsWith("src/components/ui/");

describe("design-system guard", () => {
  it("no raw hex colours outside the theme (escape: `hex-ok:` comment)", () => {
    const hits = scan(
      (line, prev) =>
        /#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3}\b(?![0-9A-Za-z])/.test(line) &&
        !/hex-ok:/.test([...prev, line].join("\n")),
      (f) =>
        !f.startsWith("src/theme/") &&
        !f.startsWith("src/fixtures/") &&
        !f.startsWith("app/_sandbox/"),
    );
    expect(fmt(hits)).toEqual([]);
  });

  it("no legacy text-size classes — use <Text variant>", () => {
    const hits = scan(
      (line) =>
        /(^|[\s"'`{])text-(xs|sm|base|lg|xl|2xl|3xl|4xl|\[\d)/.test(line),
      // RNR sources in ui/base keep our type scale too
      (f) => !inUi(f) || f.startsWith("src/components/ui/base/"),
    );
    expect(fmt(hits)).toEqual([]);
  });

  it("no font-weight classes — use <Text weight> or fontFamilyFor (they render Roboto on Android)", () => {
    const hits = scan((line) =>
      /(^|[\s"'`{])font-(light|normal|medium|semibold|bold|extrabold)\b/.test(
        line,
      ),
    );
    expect(fmt(hits)).toEqual([]);
  });

  // Audit 2026-12-24 #10: a weight that repeats the variant's own default is
  // noise and hides which texts really step off the role.
  it("no <Text weight> that repeats its variant's default", () => {
    const DEFAULT: Record<string, string> = {
      display: "semibold",
      h1: "semibold",
      h2: "semibold",
      title: "semibold",
      body: "regular",
      label: "semibold",
      caption: "regular",
      micro: "semibold",
    };
    const hits: string[] = [];
    for (const file of SOURCES.filter((f) => f.endsWith(".tsx"))) {
      const src = fs.readFileSync(path.join(ROOT, file), "utf8");
      for (const m of src.matchAll(/<Text\b([^>]*?)>/gs)) {
        const variant = /variant="(\w+)"/.exec(m[1]!)?.[1] ?? "body";
        const weight = /\sweight="(\w+)"/.exec(m[1]!)?.[1];
        if (weight && DEFAULT[variant] === weight) {
          hits.push(`${file}:${src.slice(0, m.index).split("\n").length}`);
        }
      }
    }
    expect(hits).toEqual([]);
  });

  it("no untokenised radii (rounded-2xl/3xl, bare `rounded`, rounded-[…])", () => {
    // Tailwind's own 2xl/3xl still exist (our radius scale extends it).
    const hits = scan(
      (line) =>
        /(^|[\s"'`])rounded((-[tblrse]{1,2})?-(2xl|3xl|\[)|(?=[\s"'`]))/.test(
          line,
        ) && /className|contentClassName|`/.test(line),
    );
    expect(fmt(hits)).toEqual([]);
  });

  it("spacing stays on the 4-pt scale (DESIGN_SYSTEM.md Spacing)", () => {
    // Padding, margin and gap: Tailwind numbers (true px since 0427) plus
    // `gutter`. No named steps (xs … section), no arbitrary values, half steps
    // only for the 2 px micro gaps, 5/7/9/11 only inside the ui primitives.
    const cls =
      /(^|[\s"'`{(:,])-?(gap-x|gap-y|space-x|space-y|gap|p[xytblrse]?|m[xytblrse]?)-([\w.[\]]+)/g;
    const MICRO_OK = [
      "src/components/ui/base/badge.tsx",
      "src/components/map/PriceHistogram.tsx",
    ];
    const hits = scan((line, _prev, file) => {
      for (const m of line.matchAll(cls)) {
        const v = m[3] ?? "";
        if (/^(xs|sm|md|lg|xl|section)$/.test(v) || v.startsWith("[")) {
          return true;
        }
        if (/^\d\.5$/.test(v) && !(v === "0.5" && MICRO_OK.includes(file))) {
          return true;
        }
        if (/^(5|7|9|11)$/.test(v) && !inUi(file)) return true;
      }
      return false;
    });
    expect(fmt(hits)).toEqual([]);
  });

  it("sizes stay on the 4-pt grid (DESIGN_SYSTEM.md Spacing, 1121)", () => {
    // Width, height, min/max and size are real px since 1121: whole steps are
    // 4k px. Tailwind's half steps (1.5, 2.5, 3.5) still read the 14 px rem,
    // so only the 2 px hairline (0.5) and px are allowed besides whole steps.
    const cls =
      /(^|[\s"'`{(:,])(w|h|min-w|min-h|max-w|max-h|size)-(\d+\.5)(?![\d./])/;
    const hits = scan((line) => {
      const m = cls.exec(line);
      return Boolean(m && m[3] !== "0.5");
    });
    expect(fmt(hits)).toEqual([]);
  });

  // User 2026-12-25 («remove unnecessary underlines everywhere»): a link
  // reads by its weight or colour and its press, as in modern apps; only a
  // web address inside a chat message stays underlined.
  it("no underlined text outside message links", () => {
    const hits = scan(
      (line) =>
        /[cC]lassName=.*\bunderline\b/.test(line) ||
        /textDecorationLine/.test(line),
      (f) => f !== "src/features/chat/messageLinks.tsx",
    );
    expect(fmt(hits)).toEqual([]);
  });

  it("no raw Modal outside the Sheet/Overlay engine", () => {
    const hits = scan(
      (line) =>
        /<Modal\b/.test(line) || /\bModal\b.*from "react-native"/.test(line),
      (f) =>
        f !== "src/components/ui/Sheet.tsx" &&
        f !== "src/components/ui/Overlay.tsx",
    );
    // multi-line react-native imports: check the specifier list too
    const imports = SOURCES.filter(
      (f) =>
        f !== "src/components/ui/Sheet.tsx" &&
        f !== "src/components/ui/Overlay.tsx",
    ).filter((f) =>
      /import\s*\{[^}]*\bModal\b[^}]*\}\s*from\s*"react-native"/.test(
        fs.readFileSync(path.join(ROOT, f), "utf8"),
      ),
    );
    expect([...fmt(hits), ...imports]).toEqual([]);
  });

  it("Ionicons only through <Icon> (escape: `raw-icon:` comment with the reason)", () => {
    const hits = scan(
      (line, prev) =>
        /<Ionicons\b/.test(line) &&
        !/raw-icon:/.test([...prev, line].join("\n")),
      (f) => f !== "src/components/ui/Icon.tsx",
    );
    expect(fmt(hits)).toEqual([]);
  });

  it("Material Community Icons only through <PinGlyph> (map pins, Phase 19)", () => {
    const hits = scan(
      (line) => /<MaterialCommunityIcons\b/.test(line),
      (f) => f !== "src/components/ui/PinGlyph.tsx",
    );
    expect(fmt(hits)).toEqual([]);
  });

  // Base layer (React Native Reusables, DESIGN_SYSTEM.md §4): adapted sources
  // in src/components/ui/base/ keep our tokens and are reached only through
  // the src/components/ui primitives.
  const inBase = (f: string) => f.startsWith("src/components/ui/base/");
  const BASE_RULES: [string, RegExp][] = [
    [
      "shadcn muted slot (ours is grey text)",
      /\b(bg|border)-muted\b|muted-foreground/,
    ],
    ["dark: variant (ThemeRoot sets the scheme)", /(^|[\s"'`])dark:[a-z]/],
    [
      "press/hover/focus variants (our Pressable gives press feedback)",
      /(^|[\s"'`])(group-)?(active|hover|focus|focus-visible):[a-z]/,
    ],
    [
      "breakpoint variants (sizes come from our tokens)",
      /(^|[\s"'`])(sm|md|lg|xl|2xl):[a-z]/,
    ],
    ["lucide icons (we use <Icon>)", /lucide/],
    [
      "kebab colour keys (classes use the camelCase keys: bg-surfaceMuted)",
      /\b(bg|text|border)-(surface-(muted|raised)|on-(ink|ember|success|danger|media)|ember-(strong|text)|(success|danger|warning)-text)\b/,
    ],
  ];

  it("base layer rules match their samples", () => {
    const samples: Record<string, string> = {
      "shadcn muted slot (ours is grey text)":
        'className="bg-muted text-muted-foreground"',
      "dark: variant (ThemeRoot sets the scheme)":
        'className="bg-surface dark:bg-ink"',
      "press/hover/focus variants (our Pressable gives press feedback)":
        'className="bg-primary group-active:text-accent-foreground"',
      "breakpoint variants (sizes come from our tokens)":
        'className="h-10 sm:h-9"',
      "lucide icons (we use <Icon>)":
        'import { X } from "lucide-react-native";',
      "kebab colour keys (classes use the camelCase keys: bg-surfaceMuted)":
        'className="bg-surface-muted"',
    };
    // each press-state form is caught
    const press = BASE_RULES[2]![1];
    for (const s of [
      "active:bg-x",
      "hover:bg-x",
      "focus-visible:ring-x",
      "group-hover:underline",
    ])
      expect(press.test(`"${s}"`)).toBe(true);
    for (const [name, re] of BASE_RULES)
      expect(re.test(samples[name] ?? "")).toBe(true);
    // our own classes stay legal
    for (const [, re] of BASE_RULES) {
      expect(re.test('className="text-muted bg-surfaceMuted"')).toBe(false);
      expect(re.test("const darkMode = 'x';")).toBe(false);
    }
  });

  it("base layer keeps our tokens (no muted slot, dark:, press or breakpoint variants, lucide, kebab colours)", () => {
    const hits = scan(
      (line) => BASE_RULES.some(([, re]) => re.test(line)),
      inBase,
    );
    expect(fmt(hits)).toEqual([]);
  });

  it("src/components/ui/base is imported only by src/components/ui", () => {
    const hits = scan(
      (line) =>
        /from\s+["'](@\/components\/ui\/base|\.\.?\/(.*\/)?base)(\/|["'])/.test(
          line,
        ),
      (f) => !inUi(f),
    );
    expect(fmt(hits)).toEqual([]);
  });

  it("no active:/focus:/hover: in Pressable contentClassName (they block presses)", () => {
    const hits = scan((line) =>
      /contentClassName=.*\b(active|focus|hover):/.test(line),
    );
    expect(fmt(hits)).toEqual([]);
  });

  it("radio and checkbox rows say checked, not selected (TalkBack, ledger 0404)", () => {
    const ROLE = String.raw`accessibilityRole="(radio|checkbox)"`;
    // `selected` as a key ({ selected } / { selected: x }), not as a value
    const STATE = String.raw`accessibilityState=\{\{(?:[^}]*?,)?\s*selected\s*[:,}]`;
    const sameElement = new RegExp(
      `${ROLE}[^<]{0,400}?${STATE}|${STATE}[^<]{0,400}?${ROLE}`,
    );
    expect(
      sameElement.test(
        '<Pressable\n accessibilityRole="radio"\n accessibilityState={{ selected: on }}',
      ),
    ).toBe(true);
    expect(
      sameElement.test(
        '<Pressable\n accessibilityRole="radio"\n accessibilityState={{ checked: selected }}',
      ),
    ).toBe(false);
    expect(
      sameElement.test(
        '<Pressable\n accessibilityRole="checkbox"\n accessibilityState={{ disabled, selected }}',
      ),
    ).toBe(true);
    const hits = SOURCES.filter((f) =>
      sameElement.test(fs.readFileSync(path.join(ROOT, f), "utf8")),
    );
    expect(hits).toEqual([]);
  });

  it("one back arrow: every Tilbake button uses BACK_ICON (user 2026-11-09)", () => {
    const hits = scan(
      (line, prev) =>
        /label="Tilbake"/.test(line) &&
        !/icon=\{BACK_ICON\}/.test([...prev, line].join("\n")),
    );
    expect(fmt(hits)).toEqual([]);
  });

  it("back buttons have no circle: a Tilbake IconButton sets no variant (user 2026-11-15)", () => {
    const button = /<IconButton\b(?:(?!<IconButton\b)[\s\S])*?\/>/g;
    const hits = SOURCES.filter((f) =>
      (fs.readFileSync(path.join(ROOT, f), "utf8").match(button) ?? []).some(
        (el) => /label="Tilbake"/.test(el) && /\bvariant=/.test(el),
      ),
    );
    expect(hits).toEqual([]);
    // the pattern catches the old outlined back button
    const old = `<IconButton\n  icon={BACK_ICON}\n  label="Tilbake"\n  variant="outline"\n  onPress={onBack}\n/>`;
    expect((old.match(button) ?? []).some((el) => /\bvariant=/.test(el))).toBe(
      true,
    );
  });

  it("shadows only through useElevation(), which follows the theme (dark is flat since 0745)", () => {
    const hits = scan(
      (line) =>
        /\bboxShadow\b|\bshadow(Color|Opacity|Radius|Offset)\b/.test(line),
      (file) => !file.startsWith("src/theme/"),
    );
    expect(fmt(hits)).toEqual([]);
  });

  it("no InteractionManager (deprecated; deferred updates did not paint in Modals)", () => {
    const hits = scan((line) => /\bInteractionManager\b/.test(line));
    expect(fmt(hits)).toEqual([]);
  });

  it("status bar only via the focus-aware StatusBarStyle (a mounted <StatusBar> outlived its screen)", () => {
    const hits = scan(
      (line) => /from "expo-status-bar"/.test(line),
      (file) => !file.endsWith("ui/StatusBarStyle.tsx"),
    );
    expect(fmt(hits)).toEqual([]);
  });

  it("reduced motion only through @/hooks/useReducedMotion (it adds Tilgjengelighet's switch)", () => {
    const hits = scan(
      (line) =>
        /useReducedMotion/.test(line) && /react-native-reanimated/.test(line),
      (file) => !file.endsWith("hooks/useReducedMotion.ts"),
    );
    expect(fmt(hits)).toEqual([]);
  });

  it("display decimals only through src/lib/format.ts (nb-NO comma)", () => {
    const hits = scan(
      (line) => /\.toFixed\(/.test(line),
      (file) => !file.endsWith("lib/format.ts"),
    );
    expect(fmt(hits)).toEqual([]);
  });

  // Audit 2026-12-24 #8: the card shell and the icon disc are primitives.
  // A View drawing `rounded-md border border-line bg-surface` is a <Card>; a
  // pressable card keeps its Pressable with that shell in contentClassName.
  it("card shells and icon discs through <Card> / <IconDisc>", () => {
    const SHELL = ["rounded-md", "border", "border-line", "bg-surface"];
    const isShell = (cls: string) => {
      const set = cls.split(/\s+/);
      // A chat bubble (a corner of its own) is not a card.
      if (set.some((c) => /^rounded-[tblr]{1,2}-/.test(c))) return false;
      return SHELL.every((c) => set.includes(c));
    };
    const hits = scan(
      (line, prev) => {
        const m = line.match(/className="([^"]*)"/);
        if (!m) return false;
        const onView =
          /<View\b/.test(line) || /<View\s*$/.test(prev[prev.length - 1] ?? "");
        if (!onView) return false;
        return (
          isShell(m[1]!) ||
          /^h-(9|1[01]) w-(9|1[01]) items-center justify-center rounded-(full|sm) bg-/.test(
            m[1]!,
          )
        );
      },
      (f) => !inUi(f) && !f.startsWith("app/_sandbox/"),
    );
    expect(fmt(hits)).toEqual([]);
  });

  // Audit 2026-12-24 #9: press feedback comes from the ui Pressable's presets.
  it("press scales are presets: `press` not a pressedScale number outside ui", () => {
    const hits = scan(
      (line) => /pressedScale=\{\s*[\d.]+\s*\}/.test(line),
      (f) => !inUi(f) && !f.startsWith("app/_sandbox/"),
    );
    expect(fmt(hits)).toEqual([]);
  });

  // React Native's own Pressable has no press feedback and records no tap
  // origin. These files keep it on purpose; anything else uses the ui one.
  it("React Native's Pressable only where it is a gesture surface, tap zone or scrim", () => {
    const KEEP = new Set([
      "app/chat/[id]/index.tsx", // the bubble: long-press reactions inside a pan gesture
      "app/(tabs)/_layout.tsx", // the tab bar's button, the navigator's own
      "src/components/map/MapCanvas.tsx", // web SoftMap: the map scrim and pin hit boxes
      "src/components/swipe/SwipeDeck.tsx", // the card under the deck's pan gesture
      "src/components/swipe/SwipeActions.tsx", // discs that follow the drag's own animation
      "src/components/swipe/PhotoCarousel.tsx", // invisible left/right tap halves
      "src/components/SteppedSlider.tsx", // invisible tap zones on the track
      "src/features/chat/ChatRow.tsx", // swipe row and the actions behind it
      "src/features/chat/SwipeActions.tsx", // actions behind a swipe row (chats, Varsler)
      "src/features/chat/ChatPeek.tsx", // the scrim that closes the peek
      "src/features/system/CrashScreen.tsx", // renders with no app providers
    ]);
    const hits: string[] = [];
    for (const file of SOURCES.filter(
      (f) => f.endsWith(".tsx") && !inUi(f) && !f.startsWith("app/_sandbox/"),
    )) {
      const src = fs.readFileSync(path.join(ROOT, file), "utf8");
      const rn = src.match(/import\s*\{([^}]*)\}\s*from\s*"react-native"/);
      if (rn && /(^|[\s,])Pressable([\s,]|$)/.test(rn[1]!) && !KEEP.has(file)) {
        hits.push(file);
      }
    }
    expect(hits).toEqual([]);
  });

  // Audit 2026-12-24 guard rules 1–3.
  it("no hand-drawn radio rings or checkboxes (RadioMark / CheckboxMark)", () => {
    const hits = scan(
      (line) =>
        /\bh-5 w-5\b[^"]*rounded-(full|xs)[^"]*\bborder(-2)? border-(line|edge|ink)\b/.test(
          line,
        ),
      // The workspace Stepper's step dots share the mark's 20 px since 1121;
      // they are a timeline, not a choice.
      (f) =>
        !inUi(f) &&
        !f.startsWith("app/_sandbox/") &&
        f !== "src/features/workspace/Stepper.tsx",
    );
    expect(fmt(hits)).toEqual([]);
  });

  it("a TextInput's fontSize follows Større tekst (× useInAppTextScale)", () => {
    const hits: string[] = [];
    for (const file of SOURCES.filter(
      (f) => f.endsWith(".tsx") && !inUi(f) && !f.startsWith("app/_sandbox/"),
    )) {
      const src = fs.readFileSync(path.join(ROOT, file), "utf8");
      if (!src.includes("<TextInput")) continue;
      src.split(/\r?\n/).forEach((line, i) => {
        if (/fontSize:\s*\d+(\.\d+)?\s*[,}]/.test(line)) {
          hits.push(`${file}:${i + 1}  ${line.trim()}`);
        }
      });
    }
    expect(hits).toEqual([]);
  });

  it("waits after a sheet use presentation.afterExit (escape: `timer-ok:` comment)", () => {
    const hits = scan(
      (line, prev) =>
        /setTimeout\(.*,\s*2\d\d\s*\)|^\s*\}\s*,\s*2\d\d\s*\)/.test(line) &&
        ![line, ...prev].some((l) => l.includes("timer-ok:")),
      (f) => !f.startsWith("app/_sandbox/"),
    );
    expect(fmt(hits)).toEqual([]);
  });

  it("haptics only at the chosen moments (user 2026-11-09: 'Also key taps')", () => {
    // Which file may vibrate, and how (src/lib/haptics.ts names the
    // strengths). Plain buttons, navigation, chips and switches stay silent,
    // expo-haptics only loads through src/lib/haptics.ts, and the ui
    // primitives take no `haptic` prop.
    const MOMENTS: Record<string, string[]> = {
      // A dragged card crosses the commit line.
      "src/components/swipe/SwipeDeck.tsx": ["selection"],
      // Swipe to reply, the reactions opening, a message sent.
      "app/chat/[id]/index.tsx": ["longPress", "selection", "tap"],
      // Save or like turns on.
      "src/components/ui/HeartToggle.tsx": ["toggleOn"],
      // A long press opens a row's "Flere valg" menu.
      "src/components/ui/ListRow.tsx": ["longPress"],
      // Holding on a person peeks at their profile (2026-12-19).
      "src/features/people/profilePeek.ts": ["longPress"],
      // Each step of the Avstand and Varighet sliders (the price slider stays silent).
      "src/components/SteppedSlider.tsx": ["selection"],
      // Joined; published, created or sent in.
      "src/components/experience/JoinedSheet.tsx": ["success"],
      "src/features/add/AddWizard.tsx": ["success"],
      // The account made at the end of onboarding («Du er inne»).
      "src/features/onboarding/DoneScreen.tsx": ["success"],
    };
    const hits = scan(
      (line) =>
        /expo-haptics/.test(line) ||
        /\bhaptics\b/.test(line) ||
        /\bhaptic=/.test(line),
      (file) => !file.endsWith("lib/haptics.ts") && !(file in MOMENTS),
    );
    expect(fmt(hits)).toEqual([]);
    for (const [file, allowed] of Object.entries(MOMENTS)) {
      const code = fs.readFileSync(path.join(ROOT, file), "utf8");
      const used = [
        ...new Set((code.match(/haptics\.\w+/g) ?? []).map((m) => m.slice(8))),
      ].sort();
      expect({ file, used }).toEqual({ file, used: [...allowed].sort() });
    }
    // The Sveip tick fires from a gesture worklet, so through runOnJS.
    const deck = fs.readFileSync(
      path.join(ROOT, "src/components/swipe/SwipeDeck.tsx"),
      "utf8",
    );
    expect((deck.match(/haptics\.\w+/g) ?? []).length).toBe(
      (deck.match(/runOnJS\(haptics\.\w+\)/g) ?? []).length,
    );
  });

  // HIG review 0836 (44 pt): a caption link with hitSlop 8 was 32 pt, a
  // bare 20 px glyph 36. A pressable whose only child is a Text or an Icon
  // and that has no size of its own (no height, padding or style) takes its
  // whole target from hitSlop, so that slop is a named constant sized for
  // 48 (Android's 48 dp since the audit of 2026-12-24): LINK_SLOP for text,
  // ICON_SLOP for a glyph. A control with a look of its own uses IconButton,
  // Button or Chip, or sets a style (ICON_TARGET, LINK_TARGET, ROW_TARGET).
  it("text links and bare glyphs reach 48 dp (LINK_SLOP / ICON_SLOP)", () => {
    const smallest = { caption: 16, glyph: 16 };
    expect(touchTarget).toBe(48);
    expect(
      smallest.caption + LINK_SLOP.top + LINK_SLOP.bottom,
    ).toBeGreaterThanOrEqual(touchTarget);
    expect(smallest.glyph + 2 * ICON_SLOP).toBeGreaterThanOrEqual(touchTarget);
    expect(
      Math.min(ICON_TARGET.minWidth, ICON_TARGET.minHeight),
    ).toBeGreaterThanOrEqual(touchTarget);
    expect(LINK_TARGET.minHeight).toBeGreaterThanOrEqual(touchTarget);
    expect(ROW_TARGET.minHeight).toBeGreaterThanOrEqual(touchTarget);

    const PRESS = /^(Pressable|UIPressable|RNPressable|TouchableOpacity)$/;
    const SIZED = /\b(min-)?h-(\d|target)|\bp[ytb]?-\d|\bsize-\d/;
    // Short of the target (audit 2026-12-24 #7, real px since 1121): h-10
    // is 40 px and h-11 44; a pressable sized for a target uses h-target /
    // min-h-target (48 px) or a style.
    const REM_TRAP = /\b(min-)?h-1[01]\b/;
    // Two text links stacked with no gap split LINK_SLOP between them, or the
    // lower one's slop wins the upper one's taps (map check 2026-12-25: the
    // peek's «N treff» took most taps on «Oslo ⌄»). Each named here keeps
    // LINK_SLOP on every side but the one facing its neighbour.
    const SPLIT_SLOP: Record<string, RegExp> = {
      "src/components/map/MapBrowseSheet.tsx": /^\{(AREA_SLOP|COUNT_SLOP)\}$/,
    };
    const hits: string[] = [];
    for (const file of SOURCES.filter(
      (f) => f.endsWith(".tsx") && !f.startsWith("app/_sandbox/"),
    )) {
      const src = fs.readFileSync(path.join(ROOT, file), "utf8");
      const sf = ts.createSourceFile(
        file,
        src,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX,
      );
      const visit = (node: ts.Node) => {
        if (
          (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) &&
          PRESS.test(
            (ts.isJsxElement(node)
              ? node.openingElement
              : node
            ).tagName.getText(sf),
          )
        ) {
          const el = ts.isJsxElement(node) ? node.openingElement : node;
          const cls = el.attributes.properties
            .filter(
              (p): p is ts.JsxAttribute =>
                ts.isJsxAttribute(p) &&
                /^(className|contentClassName)$/.test(p.name.getText(sf)),
            )
            .map((p) => p.initializer?.getText(sf) ?? "")
            .join(" ");
          if (REM_TRAP.test(cls)) {
            const line =
              sf.getLineAndCharacterOfPosition(el.getStart(sf)).line + 1;
            hits.push(`${file}:${line}  rem-trap height (use h-target)`);
          }
        }
        if (ts.isJsxElement(node)) {
          const open = node.openingElement;
          const kids = node.children.filter(
            (c) => !(ts.isJsxText(c) && !c.text.trim()),
          );
          const only = kids.length === 1 ? kids[0] : undefined;
          const childTag =
            only && ts.isJsxElement(only)
              ? only.openingElement.tagName.getText(sf)
              : only && ts.isJsxSelfClosingElement(only)
                ? only.tagName.getText(sf)
                : "";
          if (
            PRESS.test(open.tagName.getText(sf)) &&
            (childTag === "Text" || childTag === "Icon")
          ) {
            const attr = (name: string) =>
              open.attributes.properties.find(
                (p): p is ts.JsxAttribute =>
                  ts.isJsxAttribute(p) && p.name.getText(sf) === name,
              );
            const classes = ["className", "contentClassName"]
              .map((n) => attr(n)?.initializer?.getText(sf) ?? "")
              .join(" ");
            const sized =
              !!attr("style") || !!attr("contentStyle") || SIZED.test(classes);
            const slop = attr("hitSlop")?.initializer?.getText(sf) ?? "";
            if (
              !sized &&
              !/^\{(LINK_SLOP|ICON_SLOP)\}$/.test(slop) &&
              !SPLIT_SLOP[file]?.test(slop)
            ) {
              const line =
                sf.getLineAndCharacterOfPosition(open.getStart(sf)).line + 1;
              hits.push(`${file}:${line}  hitSlop=${slop || "none"}`);
            }
          }
        }
        ts.forEachChild(node, visit);
      };
      visit(sf);
    }
    expect(hits).toEqual([]);
  });

  // Hierarchy pass 2026-12-25 (1037, DESIGN_SYSTEM.md "Hierarchy and page
  // layout"): section headings go through <Section> (`size="large"` = h1 on
  // content pages), so a loose h1 is a page title or a figure, in these files.
  it("h1 only as a page title or figure; section headings through <Section>", () => {
    const H1_OK = new Set([
      "src/components/ui/Header.tsx", // hub / tab-root large title
      "src/components/ui/Section.tsx", // content-page section heading
      "app/state/[kind].tsx", // system page title
      "src/components/states/SystemState.tsx", // system page title
      "src/features/add/KindMenu.tsx", // Legg til's page title
      "src/components/experience/ExperiencePage.tsx", // Om verten's host name (figure, one step under the display title; founder 2026-12-25)
      "src/features/add/ReviewSteps.tsx", // preview titles of the draft
      "src/features/creators/CreatorWelcomeScreen.tsx", // page title
      "src/features/marketplace/ListingScreen.tsx", // listing title
      "src/features/onboarding/UnderageScreen.tsx", // page title
      "src/features/onboarding/steps/startSteps.tsx", // onboarding title
      "src/features/people/InviteScreen.tsx", // the invite code (figure)
      "src/features/profile/ProfileCards.tsx", // a calendar date (figure)
      "src/features/workspace/WorkspaceScreens.tsx", // a stat value (figure)
    ]);
    const hits = scan(
      (line) => /variant=("h1"|\{[^}]*"h1")/.test(line),
      (f) => !H1_OK.has(f) && !f.startsWith("app/_sandbox/"),
    );
    expect(fmt(hits)).toEqual([]);
  });

  it("content-page rhythm (px-6 sides, gap-8 sections) only on content pages", () => {
    const CONTENT = new Set([
      "src/components/experience/ExperiencePage.tsx",
      "src/components/place/PlacePage.tsx",
      "src/components/map/MapDetailSheet.tsx", // the map's page sheet
      "src/features/experience/ExperienceScreen.tsx",
      "src/features/place/PlaceScreen.tsx",
      "src/features/entity/EntityPage.tsx", // its content variant
      "src/features/community/CommunityScreen.tsx",
      "src/features/enterprise/EnterpriseScreen.tsx",
      "src/features/marketplace/ListingScreen.tsx", // a listing
      // Full-bleed pages with their own centred column:
      "src/components/GuestPage.tsx",
      "src/components/WhatsNewSheet.tsx",
      "app/index.tsx",
      "src/features/add/ReviewSteps.tsx",
      "src/features/people/PersonPeek.tsx",
      "src/features/stories/StoryViewerScreen.tsx",
    ]);
    const hits = scan(
      (line) => /(^|[\s"'`{])(px-6|gap-8)\b/.test(line),
      (f) => !inUi(f) && !CONTENT.has(f) && !f.startsWith("app/_sandbox/"),
    );
    expect(fmt(hits)).toEqual([]);
  });

  it("siblings are spaced by the parent's gap: positive mt/mb/my only where optical", () => {
    const OPTICAL = new Set([
      "app/(auth)/welcome.tsx", // the tagline above the buttons
      "app/chat/[id]/index.tsx", // a quoted reply above its message
      "src/components/calendar/WeekCalendar.tsx", // the sheet below the strip
      "src/components/experience/ExperiencePage.tsx", // hero tags
      "src/components/experience/ExperienceSections.tsx", // card nudges
      "src/components/map/content/ReviewsContent.tsx", // review dividers
      "src/components/place/PlacePage.tsx", // tap-box compensation
      "src/features/reviews/AllReviewsScreen.tsx", // review dividers
      "src/features/sandbox/CatalogScreen.tsx", // dev-only
      // Onboarding keeps its approved layout (rounds 1–42):
      "src/features/onboarding/DoneScreen.tsx",
      "src/features/onboarding/find/StackDeck.tsx",
      "src/features/onboarding/steps/profileSteps.tsx",
      "src/features/onboarding/steps/startSteps.tsx",
    ]);
    const hits = scan(
      (line) => /(^|[\s"'`{])(mt|mb|my)-[0-9]+\b/.test(line),
      (f) => !inUi(f) && !OPTICAL.has(f) && !f.startsWith("app/_sandbox/"),
    );
    expect(fmt(hits)).toEqual([]);
  });

  it("a pressable card's shell is cardClass, not the classes typed out", () => {
    const hits = scan(
      (line) =>
        /contentClassName="[^"]*\brounded-md\b[^"]*\bborder-line\b[^"]*\bbg-surface\b(?!Muted)/.test(
          line,
        ) && /\bborder\b/.test(line),
      (f) => !inUi(f) && !f.startsWith("app/_sandbox/"),
    );
    expect(fmt(hits)).toEqual([]);
  });
});
