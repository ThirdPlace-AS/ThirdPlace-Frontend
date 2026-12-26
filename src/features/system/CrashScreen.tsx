import { router, type ErrorBoundaryProps } from "expo-router";
import { useState } from "react";
import { Pressable, Text, useColorScheme, View } from "react-native";

import { palette } from "@/theme";
import { fontFamilyFor } from "@/theme/fonts";

// Crash screen (Phase 15): the root error boundary, in the design of the PDF
// p26 error state ("Noe gikk galt"; its "Feilkode" line is left out, since no
// error codes exist). It replaces the root layout, so it cannot use the
// providers that layout sets up (theme variables, safe-area insets, portals):
// plain views, the static palette for the phone's light or dark setting
// (React Native's own hook, no provider; it was always light, review
// 2026-12-19 #17) and the brand font by name. It copies
// the shared system page (SystemState, review PR-05) by hand: title, one
// line, an ink "Prøv igjen" and a text "Til kartet". No illustration: the art
// reads the theme provider this screen does not have.
export function CrashScreen({ retry }: ErrorBoundaryProps) {
  const c = palette[useColorScheme() === "dark" ? "dark" : "light"];
  const toMap = () => {
    router.replace("/map");
    setTimeout(() => void retry(), 0);
  };
  return (
    // The state pattern's spacing (design audit 2026-12-25): the gutter at
    // the sides, 24 between the text and the buttons, 8 inside each pair.
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        gap: 24,
        paddingHorizontal: 16,
        backgroundColor: c.background,
      }}
    >
      <View style={{ gap: 8 }}>
        <Text
          accessibilityRole="header"
          style={{
            // SystemState's title, 22/26 semibold (audit P31).
            fontFamily: fontFamilyFor("semibold"),
            fontSize: 22,
            lineHeight: 26,
            textAlign: "center",
            color: c.ink,
          }}
        >
          Noe gikk galt
        </Text>
        {/* Not «Prøv igjen om litt.» over a «Prøv igjen» button (fix-all
          2026-12-25): the line says what happened, the button what to do;
          the same line as app/state's error page. No promise of when. */}
        <Text
          style={{
            fontFamily: fontFamilyFor("regular"),
            fontSize: 16,
            lineHeight: 24,
            textAlign: "center",
            color: c.muted,
          }}
        >
          Det oppsto en uventet feil i appen.
        </Text>
      </View>
      <View style={{ gap: 8 }}>
        <CrashButton
          label="Prøv igjen"
          primary
          c={c}
          onPress={() => void retry()}
        />
        <CrashButton label="Til kartet" c={c} onPress={toMap} />
      </View>
    </View>
  );
}

function CrashButton({
  label,
  primary = false,
  c,
  onPress,
}: {
  label: string;
  primary?: boolean;
  c: (typeof palette)["light"];
  onPress: () => void;
}) {
  const [pressed, setPressed] = useState(false);
  // A plain style object: a function style on a core Pressable rendered
  // nothing here (the button showed as bare text, "Prøv igjen" white on
  // white; review 2026-11-18 IJ3 / CMP-01).
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={{
        minHeight: 48,
        // The system page's buttons (review PR-05): an ink one, then a text
        // one, radius sm.
        borderRadius: 8,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: primary ? c.ink : "transparent",
        opacity: pressed ? 0.85 : 1,
      }}
    >
      <Text
        style={{
          // Button's label weight.
          fontFamily: fontFamilyFor("medium"),
          fontSize: 16,
          color: primary ? c.onInk : c.ink,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
