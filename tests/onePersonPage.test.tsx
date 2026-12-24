// Review 2026-11-18 PR-10 (0528), «Én profil per person»: a host's profile is
// their person page, with what they host under «Arrangerer»; /creator/[id]
// sends old links there; experience pages link a host to it; and your own
// page as others see it (/people/me) has no Følg, Melding or ••• menu.
// Profil shows that same page body (user 2026-12-18, 0860).
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import CreatorRedirect from "../app/creator/[id]";
import ProfileScreen from "@/features/profile/ProfileScreen";
import { ExperiencePage } from "@/components/experience/ExperiencePage";
import { experiences, experiencesHostedBy, people } from "@/fixtures";
import PersonScreen from "@/features/people/PersonScreen";
import { myHostedPublic } from "@/features/people/myHosted";
import { setGuestMode } from "@/components/map/hooks/useGuestMode";
import { getMyProfile, publicMeta, publicName } from "@/lib/myProfile";

const mockPush = jest.fn();
const mockRedirect = jest.fn();
let mockId = "";
jest.mock("expo-router", () => ({
  router: {
    push: (h: unknown) => mockPush(h),
    replace: jest.fn(),
    back: jest.fn(),
    navigate: jest.fn(),
    canGoBack: () => true,
  },
  useLocalSearchParams: () => ({ id: mockId }),
  useFocusEffect: () => {},
  Redirect: ({ href }: { href: unknown }) => {
    mockRedirect(href);
    return null;
  },
}));

const METRICS = {
  frame: { x: 0, y: 0, width: 360, height: 640 },
  insets: { top: 24, left: 0, right: 0, bottom: 0 },
};
function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <SafeAreaProvider initialMetrics={METRICS}>{children}</SafeAreaProvider>
  );
}

afterEach(() => {
  setGuestMode(false);
  mockPush.mockClear();
  mockRedirect.mockClear();
});

const host = people.find((p) => experiencesHostedBy(p.id).length > 0)!;

describe("one page per person", () => {
  it("a host's page lists what they host under Arrangerer", () => {
    mockId = host.id;
    render(<PersonScreen />, { wrapper });
    expect(screen.getByText("Arrangerer")).toBeTruthy();
    const first = experiencesHostedBy(host.id)[0]!;
    fireEvent.press(screen.getAllByText(first.title)[0]!);
    expect(mockPush).toHaveBeenLastCalledWith(`/experience/${first.id}`);
    // Still the visitor's actions.
    expect(screen.getByText("Melding")).toBeTruthy();
  });

  it("/creator/[id] sends old links to the person page", () => {
    mockId = host.id;
    render(<CreatorRedirect />);
    expect(mockRedirect).toHaveBeenCalledWith(`/people/${host.id}`);
  });

  it("an experience's host opens the person page", () => {
    const exp = experiences.find(
      (e) => e.hostId && people.some((p) => p.id === e.hostId),
    )!;
    const hostName = people.find((p) => p.id === exp.hostId)!.name;
    const onNavigate = jest.fn();
    render(
      <ExperiencePage exp={exp} onOpen={() => {}} onNavigate={onNavigate} />,
      { wrapper },
    );
    fireEvent.press(screen.getByLabelText(`${hostName}, vert. Se profilen`));
    expect(onNavigate).toHaveBeenLastCalledWith(`/people/${exp.hostId}`);
  });
});

describe("your own page as others see it", () => {
  // User 2026-12-18 (0860): the profile you see is the one others see.
  it("Profil shows the same name, line, bio and interests as /people/me", () => {
    const me = getMyProfile();
    const texts = (r: ReturnType<typeof render>) => [
      r.getByText(publicName(me)),
      r.getByText(publicMeta(me)),
      ...(me.bio ? [r.getByText(me.bio)] : []),
      // Interests are pins named for screen readers since 0874.
      ...me.interests.map((i) => r.getAllByLabelText(i)[0]),
    ];
    const tab = render(<ProfileScreen />, { wrapper });
    expect(texts(tab).every(Boolean)).toBe(true);
    // Your links and highlights show on Profil as on a person page
    // (user 2026-12-19).
    expect(tab.getByLabelText("Instagram: @ola.nordmann.tp")).toBeTruthy();
    expect(tab.getByText("Høydepunkter")).toBeTruthy();
    expect(tab.getByLabelText(/^Fotowalk/)).toBeTruthy();
    expect(tab.queryByText("Se profilen som andre ser den")).toBeNull();
    // Rediger profil lives in Innstillinger since 0870; Profil's one top
    // button opens it.
    expect(tab.queryByLabelText("Rediger profil")).toBeNull();
    fireEvent.press(tab.getByLabelText("Innstillinger"));
    expect(mockPush).toHaveBeenLastCalledWith("/settings");
    tab.unmount();

    mockId = "me";
    const page = render(<PersonScreen />, { wrapper });
    expect(texts(page).every(Boolean)).toBe(true);
    page.unmount();
  });

  it("shows your profile with nothing to follow or report", () => {
    mockId = "me";
    render(<PersonScreen />, { wrapper });
    expect(screen.getByText("Slik ser andre deg")).toBeTruthy();
    expect(screen.getByText(publicName(getMyProfile()))).toBeTruthy();
    expect(screen.queryByText("Melding")).toBeNull();
    expect(screen.queryByText("Følg")).toBeNull();
    expect(screen.queryByLabelText("Mer")).toBeNull();
  });

  it("a guest on /people/me gets the sign-in lock (review 2026-12-19)", () => {
    setGuestMode(true);
    mockId = "me";
    render(<PersonScreen />, { wrapper });
    expect(screen.queryByText("Fant ikke personen")).toBeNull();
    expect(screen.getByText("Logg inn for å se profilen din.")).toBeTruthy();
  });

  it("Neste plan is a photo card that opens the experience (2026-12-19)", () => {
    render(<ProfileScreen />, { wrapper });
    const card = screen.getByTestId("next-plan-card");
    const label = String(card.props.accessibilityLabel);
    expect(label.startsWith("Neste plan: ")).toBe(true);
    const exp = experiences.find((e) => label.includes(e.title))!;
    expect(exp).toBeTruthy();
    fireEvent.press(card);
    expect(mockPush).toHaveBeenLastCalledWith(`/experience/${exp.id}`);
  });

  it("Profil keeps what you host in an «Arrangerer» tab, not a rail (2026-12-19)", () => {
    render(<ProfileScreen />, { wrapper });
    expect(screen.queryByRole("header", { name: "Arrangerer" })).toBeNull();
    fireEvent.press(screen.getByRole("tab", { name: "Arrangerer" }));
    const hosted = myHostedPublic();
    if (hosted.length === 0) {
      expect(
        screen.getByText("Opplevelser du arrangerer, vises her."),
      ).toBeTruthy();
    } else {
      // A poster per experience (2026-12-19), named by its title first.
      fireEvent.press(
        screen.getByLabelText(new RegExp(`^${hosted[0]!.title}, `)),
      );
      expect(mockPush).toHaveBeenLastCalledWith(`/experience/${hosted[0]!.id}`);
    }
  });
});
