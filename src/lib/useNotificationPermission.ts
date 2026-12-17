import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";

import {
  readNotificationPermission,
  type NotificationPermission,
} from "@/lib/reminders";

/**
 * The phone's notification permission for ThirdPlace, read when the screen
 * mounts and again each time the app comes back to the front (the person
 * may have changed it in the phone's settings). HIG review ACCOUNT-08,
 * 0848. `refresh` reads it again after an ask. Starts as "unavailable"
 * until the first read lands, so nothing flashes.
 */
export function useNotificationPermission(): {
  permission: NotificationPermission;
  refresh: () => void;
} {
  const [permission, setPermission] =
    useState<NotificationPermission>("unavailable");
  const refresh = useCallback(() => {
    void readNotificationPermission().then(setPermission);
  }, []);
  useEffect(() => {
    let live = true;
    const read = () =>
      void readNotificationPermission().then((p) => live && setPermission(p));
    read();
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") read();
    });
    return () => {
      live = false;
      sub.remove();
    };
  }, []);
  return { permission, refresh };
}
