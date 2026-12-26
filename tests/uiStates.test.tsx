// State audit 2026-12-26: the states a modern component has and ours
// lacked. A failed photo ends its loading and shows a fallback, a failed
// avatar falls back to initials, toasts say success or error, and rows,
// fields, follow/save buttons and segmented controls can be disabled or busy.
import fs from "node:fs";
import path from "node:path";

import { afterEach, describe, expect, it, jest } from "@jest/globals";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react-native";
import { Image } from "expo-image";
import { ActivityIndicator } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import {
  OFFLINE_LABEL,
  OfflineBanner,
  offlinePillBottom,
} from "@/components/OfflineBanner";
import { ToastCard } from "@/components/Toast";
import { useMockResource } from "@/hooks/useMockResource";
import { useOfflineAtLoad } from "@/hooks/useOfflineAtLoad";
import {
  isOnline,
  setOnline,
  setPhoneReading,
  watchNetwork,
} from "@/lib/network";
import {
  Avatar,
  ErrorState,
  FollowButton,
  HeartToggle,
  Input,
  ListRow,
  LoadingImage,
  Segmented,
} from "@/components/ui";

const PHOTO = { uri: "https://example.invalid/p.jpg" };

describe("photos that fail", () => {
  it("LoadingImage ends its loading and says the image could not be shown", () => {
    render(<LoadingImage source={PHOTO} style={{ width: 100, height: 100 }} />);
    expect(screen.queryByLabelText("Bildet kunne ikke vises")).toBeNull();
    fireEvent(screen.UNSAFE_getByType(Image), "error", { error: "404" });
    expect(screen.getByLabelText("Bildet kunne ikke vises")).toBeTruthy();
    expect(screen.queryByLabelText("Laster bilde")).toBeNull();
  });

  it("Avatar falls back to the initials", () => {
    render(<Avatar name="Kari Nordmann" source={PHOTO} />);
    expect(screen.queryByText("KN")).toBeNull();
    fireEvent(screen.UNSAFE_getByType(Image), "error", { error: "404" });
    expect(screen.getByText("KN")).toBeTruthy();
  });
});

describe("toast tones", () => {
  it("an error says so to a screen reader", () => {
    render(
      <ToastCard
        toast={{ title: "Kunne ikke lagre", tone: "error" }}
        onClose={() => {}}
      />,
    );
    expect(screen.getByLabelText("Feil: Kunne ikke lagre")).toBeTruthy();
  });
});

describe("disabled and busy", () => {
  it("a disabled row is announced and ignores a press", () => {
    const onPress = jest.fn();
    render(<ListRow title="Eksporter" onPress={onPress} disabled />);
    const row = screen.getByRole("button", { name: "Eksporter" });
    expect(row.props.accessibilityState).toMatchObject({ disabled: true });
    fireEvent.press(row);
    expect(onPress).not.toHaveBeenCalled();
  });

  it("a busy row shows a spinner and ignores a second press", () => {
    const onPress = jest.fn();
    render(<ListRow title="Logg ut" onPress={onPress} busy />);
    const row = screen.getByRole("button", { name: "Logg ut" });
    expect(row.props.accessibilityState).toMatchObject({ busy: true });
    expect(screen.UNSAFE_getAllByType(ActivityIndicator)).toHaveLength(1);
    fireEvent.press(row);
    expect(onPress).not.toHaveBeenCalled();
  });

  it("a disabled field can't be typed in", () => {
    render(
      <Input label="E-post" value="a@b.no" onChangeText={() => {}} disabled />,
    );
    const field = screen.getByDisplayValue("a@b.no");
    expect(field.props.editable).toBe(false);
    expect(field.props.accessibilityState).toMatchObject({ disabled: true });
  });

  it("a busy Følg shows a spinner and ignores the press", () => {
    const onPress = jest.fn();
    render(
      <FollowButton following={false} onPress={onPress} busy name="Per" />,
    );
    expect(screen.queryByText("Følg")).toBeNull();
    const button = screen.getByRole("button", { name: "Følg Per" });
    expect(button.props.accessibilityState).toMatchObject({ busy: true });
    fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it("a disabled save button ignores the press", () => {
    const onToggle = jest.fn();
    render(
      <HeartToggle
        kind="heart"
        selected={false}
        onToggle={onToggle}
        disabled
      />,
    );
    fireEvent.press(screen.getByRole("button", { name: "Lagre" }));
    expect(onToggle).not.toHaveBeenCalled();
  });

  it("a disabled Segmented ignores a pick", () => {
    const onChange = jest.fn();
    render(
      <Segmented
        options={["Ja", "Nei"]}
        index={0}
        onChange={onChange}
        disabled
      />,
    );
    fireEvent.press(screen.getByRole("radio", { name: "Nei" }));
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("offline and error states", () => {
  afterEach(() =>
    act(() => {
      setOnline(true);
      setPhoneReading(true, true);
    }),
  );

  it("shows the offline pill only while there is no network", () => {
    render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 47, left: 0, right: 0, bottom: 34 },
        }}
      >
        <OfflineBanner />
      </SafeAreaProvider>,
    );
    expect(screen.queryByText(OFFLINE_LABEL)).toBeNull();
    act(() => setOnline(false));
    expect(screen.getByText(OFFLINE_LABEL)).toBeTruthy();
    act(() => setOnline(true));
    expect(screen.queryByText(OFFLINE_LABEL)).toBeNull();
  });

  it("goes offline from the phone's reading, unknown counts as online", () => {
    act(() => setPhoneReading(null, null));
    expect(isOnline()).toBe(true);
    act(() => setPhoneReading(true, false));
    expect(isOnline()).toBe(false);
    act(() => setPhoneReading(false, null));
    expect(isOnline()).toBe(false);
    act(() => setPhoneReading(true, true));
    expect(isOnline()).toBe(true);
    // The sandbox switch forces offline over a working network.
    act(() => setOnline(false));
    expect(isOnline()).toBe(false);
  });

  it("does nothing where NetInfo has no native module", () => {
    expect(() => watchNetwork()()).not.toThrow();
  });

  // Phone check 2026-12-26: at the top it covered the map's search bar.
  it("sits above the tab bar on a tab, above a bottom button elsewhere", () => {
    expect(offlinePillBottom(true)).toBe(57);
    expect(offlinePillBottom(false)).toBe(88);
  });

  it("gives an error with only an action the retry label", () => {
    const onAction = jest.fn();
    render(<ErrorState title="Noe gikk galt" onAction={onAction} />);
    fireEvent.press(screen.getByText("Prøv igjen"));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it("keeps a loaded map when the network drops, and loads again once back", () => {
    jest.useFakeTimers();
    const useMap = () => {
      const { offlineAtLoad, noteLoad } = useOfflineAtLoad();
      const { status, reload } = useMockResource([1, 2], {
        delayMs: 500,
        immediate: true,
        simulate: offlineAtLoad ? "error" : "success",
      });
      return { status, reload: () => (noteLoad(), reload()) };
    };
    const { result } = renderHook(useMap);
    expect(result.current.status).toBe("success");
    // A drop after the load: the map stays.
    act(() => setOnline(false));
    act(() => jest.advanceTimersByTime(600));
    expect(result.current.status).toBe("success");
    // A load that starts offline fails…
    act(() => result.current.reload());
    act(() => jest.advanceTimersByTime(600));
    expect(result.current.status).toBe("error");
    // …and comes back by itself with the network.
    act(() => setOnline(true));
    act(() => jest.advanceTimersByTime(600));
    expect(result.current.status).toBe("success");
    jest.useRealTimers();
  });
});

describe("Input counter", () => {
  it("counts a multiline field with a limit and warns at the limit", () => {
    const { rerender } = render(
      <Input
        label="Melding"
        multiline
        maxLength={10}
        value="Hei"
        onChangeText={() => {}}
      />,
    );
    expect(
      screen.getByText("3/10", { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(screen.getByLabelText("Melding").props.accessibilityHint).toBe(
      "3 av 10 tegn",
    );
    rerender(
      <Input
        label="Melding"
        multiline
        maxLength={10}
        value="0123456789"
        onChangeText={() => {}}
      />,
    );
    expect(
      screen.getByText("10/10", { includeHiddenElements: true }),
    ).toBeTruthy();
  });

  it("leaves a single-line field without the count unless asked", () => {
    render(
      <Input label="Navn" maxLength={40} value="Ola" onChangeText={() => {}} />,
    );
    expect(
      screen.queryByText("3/40", { includeHiddenElements: true }),
    ).toBeNull();
  });
  // Phone check 2026-12-26: Rediger profil's Bio showed «41/160» twice, its
  // own helper and Input's count. Screens leave the count to Input.
  it("no screen writes its own count into an Input's helper", () => {
    const files = [
      ...walk(path.join(__dirname, "..", "src")),
      ...walk(path.join(__dirname, "..", "app")),
    ].filter((f) => f.endsWith(".tsx"));
    const offenders = files.filter((f) =>
      /helper=\{`[^`]*\.length\}\//.test(fs.readFileSync(f, "utf8")),
    );
    expect(offenders.map((f) => path.relative(process.cwd(), f))).toEqual([]);
  });
});

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    return d.isDirectory() ? walk(p) : [p];
  });
}
