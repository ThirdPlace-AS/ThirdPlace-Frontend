import { useEffect, useState } from "react";
import { Keyboard } from "react-native";

/** Whether the keyboard is up: a page's photo or drawing goes while it is
 *  (onboarding spec §2 round 24/26). */
export function useKeyboardUp(): boolean {
  const [up, setUp] = useState(false);
  useEffect(() => {
    const a = Keyboard.addListener("keyboardDidShow", () => setUp(true));
    const b = Keyboard.addListener("keyboardDidHide", () => setUp(false));
    return () => {
      a.remove();
      b.remove();
    };
  }, []);
  return up;
}
