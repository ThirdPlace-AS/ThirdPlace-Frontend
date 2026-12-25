import { useRef, useState } from "react";
import {
  AccessibilityInfo,
  ScrollView,
  View,
  type TextInputInstance,
} from "react-native";

import {
  Button,
  Input,
  KeyboardAvoider,
  pageBody,
  Screen,
  TitleBlock,
} from "@/components/ui";
import { showToast } from "@/components/Toast";
import { confirmToast } from "@/copy/confirm";
import { resetTo } from "@/lib/navigation";

const PW_MIN = 8;
const PW_SHORT = "Passordet må ha minst 8 tegn.";
const PW_DIFF = "Passordene er ikke like.";

// "Lag nytt passord" (PDF p1), reached from the reset link. The password is
// checked on the device (8+ characters, both fields equal), the button
// always takes the tap and names what is missing, and the keyboard never
// hides it (whole-app review 2026-12-19, onboarding/auth #4).
// BLOCKED_CONTRACT_GAP: nothing is stored (no auth backend).
export default function ResetPassword() {
  const [pw, setPw] = useState("");
  const [again, setAgain] = useState("");
  const [tried, setTried] = useState(false);
  const againRef = useRef<TextInputInstance>(null);
  const shortErr = tried && pw.length < PW_MIN ? PW_SHORT : undefined;
  const diffErr =
    (tried || again.length > 0) && again !== pw ? PW_DIFF : undefined;

  const save = () => {
    setTried(true);
    const e = pw.length < PW_MIN ? PW_SHORT : again !== pw ? PW_DIFF : "";
    if (e) {
      AccessibilityInfo.announceForAccessibility(e);
      return;
    }
    // A session boundary: back must not return to the reset page.
    resetTo("/login");
    showToast(confirmToast.passwordChanged);
  };

  return (
    <Screen>
      <KeyboardAvoider>
        <ScrollView
          contentContainerClassName={pageBody.sections}
          keyboardShouldPersistTaps="handled"
        >
          <TitleBlock
            // The sign-in pages' one title size (layout review 2026-12-24).
            size="display"
            title="Lag nytt passord"
            subtitle="Velg et sterkt passord du ikke bruker andre steder."
            back
          />
          <View className="gap-4">
            <Input
              label="Nytt passord"
              type="newPassword"
              secureTextEntry
              value={pw}
              onChangeText={setPw}
              error={shortErr}
              helper="Minst 8 tegn"
              helperTone={pw.length >= PW_MIN ? "success" : "muted"}
              returnKeyType="next"
              onSubmitEditing={() => againRef.current?.focus()}
            />
            <Input
              label="Bekreft passord"
              placeholder="Gjenta passordet"
              type="newPassword"
              secureTextEntry
              value={again}
              onChangeText={setAgain}
              error={diffErr}
              inputRef={againRef}
              returnKeyType="done"
              onSubmitEditing={save}
            />
            <Button label="Lagre nytt passord" variant="ink" onPress={save} />
          </View>
        </ScrollView>
      </KeyboardAvoider>
    </Screen>
  );
}
