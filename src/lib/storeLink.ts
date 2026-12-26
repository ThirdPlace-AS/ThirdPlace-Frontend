import Constants from "expo-constants";
import { Platform } from "react-native";

type StoreConfig = {
  ios?: { appStoreUrl?: string };
  android?: { playStoreUrl?: string };
} | null;

/**
 * The store page for «Oppdater nå» (HIG review ACCOUNT-07, 0842): the App
 * Store on an iPhone, Google Play elsewhere, read from app.json's
 * `ios.appStoreUrl` / `android.playStoreUrl`. BLOCKED_CONTRACT_GAP: the app
 * has no App Store id yet, so an iPhone gets no link (null) until
 * `ios.appStoreUrl` is set; the caller then leaves the button out.
 */
export function storeUrl(
  os: string = Platform.OS,
  config: StoreConfig = Constants.expoConfig ?? null,
): string | null {
  const url =
    os === "ios" ? config?.ios?.appStoreUrl : config?.android?.playStoreUrl;
  return url || null;
}
