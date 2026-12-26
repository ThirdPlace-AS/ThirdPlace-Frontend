// Phase 12 H4: the experience page follows the founder's reference video and
// shows every fact once (founder 2026-11-06): rating line under the
// description, icon rows for host / where / duration + language / what's
// included / latest review / participants, a Vurderinger section, and no
// duplicated "when"/"påmeldt"/Lagre-Del-Rapporter row.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import {
  durationLabel,
  ExperiencePage,
  experienceChips,
  includedLabel,
  languageLabel,
} from "@/components/experience/ExperiencePage";
import {
  areaFor,
  experienceCaption,
  hostPerson,
  moreExperiences,
  nextTimeLabel,
} from "@/components/experience/experienceMeta";
import { experienceKindLabel } from "@/components/map/services/itemType";
import { PageScrollContext } from "@/components/pageScroll";
import { interestById } from "@/fixtures/catalog/interests";
import {
  AvailabilitySection,
  ChatSection,
  MeetingSection,
  SessionSheet,
  thingsToKnow,
} from "@/components/experience/ExperienceSections";
import {
  resetExperienceSessions,
  useExperienceSession,
} from "@/components/experience/useExperienceSession";
import { ExperienceJoinBar } from "@/components/map/content/ExperienceJoinBar";
import { resetExperienceJoins } from "@/components/map/hooks/useExperienceJoin";
import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import {
  chatForExperience,
  experienceById,
  experiences,
  experiencesHostedBy,
  people,
  placeById,
  ratingOf,
  reviewsForExperience,
  sessionsFor,
} from "@/fixtures";
import { createExperience, resetCreated } from "@/fixtures/created";
import { shortSessionLabel } from "@/lib/dates";
import { formatRating } from "@/lib/format";
import { isFull } from "@/lib/going";
import { resetJoinedChats } from "@/lib/joinedChats";

// e1 is in the demo account's plans, and the page follows those plans
// (0967). These tests start from an account that has not joined it yet.
jest.mock("@/lib/newAccount", () => {
  const real =
    jest.requireActual<typeof import("@/lib/newAccount")>("@/lib/newAccount");
  const viewer = () => ({ ...real.viewer(), plans: [] });
  return { ...real, viewer, useViewer: viewer };
});

const METRICS = {
  frame: { x: 0, y: 0, width: 360, height: 640 },
  insets: { top: 24, left: 0, right: 0, bottom: 0 },
};
function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <SafeAreaProvider initialMetrics={METRICS}>{children}</SafeAreaProvider>
  );
}

const e1 = experienceById("e1")!;

function renderPage(
  over: Partial<React.ComponentProps<typeof ExperiencePage>> = {},
) {
  return render(
    <ExperiencePage
      exp={e1}
      onOpen={jest.fn()}
      onNavigate={jest.fn()}
      {...over}
    />,
    { wrapper },
  );
}

describe("ExperiencePage", () => {
  it("leaves «Hva er inkludert» out when nothing is included (walk 2026-12-26)", () => {
    renderPage({ exp: { ...e1, included: [] } });
    expect(screen.queryByText("Hva er inkludert")).toBeNull();
  });

  it("shows what the creator entered, each once", () => {
    renderPage();
    const reviews = reviewsForExperience("e1");
    const { score, count } = ratingOf(reviews);
    for (const text of [
      e1.title,
      e1.about,
      formatRating(score),
      `${count} vurderinger`,
      // When first: the next time and its hours (info walk B1), then how
      // long and the language on one line.
      nextTimeLabel(e1)!.title,
      `${durationLabel(e1)} · ${languageLabel(e1)}`,
      "Hva er inkludert",
      includedLabel(e1),
      // Seats at the next time, as the join card counts them (item 15).
      `${e1.going} av ${e1.capacity} plasser tatt`,
      "Se deltakere",
      "Morgenkaffe-gjengen",
      "Vis alle vurderinger",
      "Slik fungerer vurderinger",
      "Flere opplevelser i området",
      "Om verten",
      "Få hjelp eller rapporter",
      ...experienceChips(e1),
    ]) {
      expect(screen.getAllByText(text).length).toBeGreaterThan(0);
    }
    expect(screen.getByText(/^Vert: /)).toBeTruthy();
    // The rail shows the reviews; no «Siste anmeldelse» row repeats one
    // (controls review 2026-12-24, item 50).
    expect(screen.queryByText("Siste anmeldelse")).toBeNull();
    // Review 2026-11-18 C2 (#5): no check-in entry without a GPS check.
    expect(screen.queryByText("Sjekk inn når du er der")).toBeNull();
    // Section title "★ 4,7 · 3 vurderinger".
    expect(
      screen.getByText(`★ ${formatRating(score)} · ${count} vurderinger`),
    ).toBeTruthy();
  });

  it("does not repeat facts the old page showed twice", () => {
    renderPage();
    // When lives in Tilgjengelighet / the join card, not in a status line.
    expect(screen.queryByText(e1.when)).toBeNull();
    expect(screen.queryByText(/påmeldt/)).toBeNull();
    expect(screen.queryByText("Åpen")).toBeNull();
    // Lagre / Del moved to the sheet header and top bar.
    expect(screen.queryByText("Lagre")).toBeNull();
    expect(screen.queryByText("Del")).toBeNull();
    // Each chip once, even when a tag is also a vibe.
    const chips = experienceChips(e1);
    expect(new Set(chips.map((c) => c.toLowerCase())).size).toBe(chips.length);
  });

  it("an invite names who sent it at the top (walk 4, 2026-12-25)", () => {
    const friend = people[0]!;
    renderPage({ invitedBy: friend.id });
    expect(screen.getByLabelText(`${friend.name} inviterte deg`)).toBeTruthy();
    screen.unmount();
    renderPage();
    expect(screen.queryByText(/inviterte deg/)).toBeNull();
  });

  it("opens sub-views and pages", () => {
    const onOpen = jest.fn();
    const onNavigate = jest.fn();
    renderPage({ onOpen, onNavigate });
    fireEvent.press(screen.getByRole("button", { name: /Se deltakere/ }));
    expect(onOpen).toHaveBeenCalledWith({ kind: "attendees", id: "e1" });
    // Not the viewer's experience: no host view (0464).
    expect(screen.queryByText("Administrer")).toBeNull();
    fireEvent.press(screen.getByText("Vis alle vurderinger"));
    expect(onNavigate).toHaveBeenCalledWith("/experience/e1/reviews");
  });

  it("the rating link scrolls to the page's reviews, else opens them", () => {
    const onNavigate = jest.fn();
    const scrollToAnchor = jest.fn(() => true);
    render(
      <PageScrollContext.Provider value={{ scrollToAnchor }}>
        <ExperiencePage exp={e1} onOpen={jest.fn()} onNavigate={onNavigate} />
      </PageScrollContext.Provider>,
      { wrapper },
    );
    fireEvent.press(screen.getByRole("link", { name: /Gå til vurderingene/ }));
    expect(scrollToAnchor).toHaveBeenCalledTimes(1);
    expect(onNavigate).not.toHaveBeenCalled();

    // No scrolling host (Sveip's details): all reviews, as before.
    screen.unmount();
    renderPage({ onNavigate });
    fireEvent.press(screen.getByRole("link", { name: /Gå til vurderingene/ }));
    expect(onNavigate).toHaveBeenCalledWith("/experience/e1/reviews");
  });

  it("the meeting map opens full screen; Vis på kartet leaves after it closes", () => {
    jest.useFakeTimers();
    try {
      const onShowOnMap = jest.fn();
      render(<MeetingSection exp={e1} onShowOnMap={onShowOnMap} />, {
        wrapper,
      });
      fireEvent.press(screen.getByRole("button", { name: /Åpne kartet/ }));
      expect(onShowOnMap).not.toHaveBeenCalled();
      expect(screen.getByRole("button", { name: "Lukk" })).toBeTruthy();
      fireEvent.press(screen.getByText("Vis på kartet"));
      expect(onShowOnMap).not.toHaveBeenCalled();
      act(() => jest.advanceTimersByTime(300));
      expect(onShowOnMap).toHaveBeenCalledTimes(1);
    } finally {
      jest.useRealTimers();
    }
  });

  it("whole places, groups and other experiences open as pages", () => {
    const onOpen = jest.fn();
    const onNavigate = jest.fn();
    renderPage({ onOpen, onNavigate });
    const place = placeById(e1.placeId)!;
    fireEvent.press(screen.getByText(place.name));
    expect(onNavigate).toHaveBeenCalledWith(`/place/${place.id}`);
    const other = moreExperiences(e1)[0]!;
    fireEvent.press(
      screen.getByRole("button", {
        // The card reads its title, kind, length, price and rating.
        name: new RegExp(`^${other.title}, ${experienceKindLabel(other)}, `),
      }),
    );
    expect(onNavigate).toHaveBeenCalledWith(`/experience/${other.id}`);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("the join card shows price and the join action", () => {
    render(<ExperienceJoinBar id="e1" />, { wrapper });
    expect(screen.getByText("Gratis")).toBeTruthy();
    expect(screen.getByText("Bli med")).toBeTruthy();
  });

  // Flow review 2026-12-22 (F5): «Du er med» opens in the press's commit;
  // the join (which re-renders the whole page) follows once it is up.
  it("Bli med opens «Du er med» first, then marks the join", () => {
    jest.useFakeTimers();
    try {
      render(<ExperienceJoinBar id="e1" />, { wrapper });
      fireEvent.press(screen.getByText("Bli med"));
      expect(screen.getByText("Du er med")).toBeTruthy();
      expect(screen.queryByLabelText(/Du er påmeldt/)).toBeNull();
      act(() => jest.advanceTimersByTime(400));
      // The bar shows the date; «Du er påmeldt» is in its label (phone walk
      // 2026-12-24).
      expect(screen.getByLabelText(/Du er påmeldt/)).toBeTruthy();
    } finally {
      act(() => resetExperienceJoins());
      jest.useRealTimers();
    }
  });

  // Walk 4 (user 2026-12-25): Godta on a Varsler invite answers it on
  // arrival, as a press on Bli med would; once, and only after the page is up.
  it("an accepted invite opens «Du er med» once the page has arrived", () => {
    jest.useFakeTimers();
    try {
      render(<ExperienceJoinBar id="e1" acceptInvite />, { wrapper });
      expect(screen.queryByText("Du er med")).toBeNull();
      act(() => jest.advanceTimersByTime(1000));
      expect(screen.getByText("Du er med")).toBeTruthy();
      act(() => jest.advanceTimersByTime(400));
      expect(screen.getByLabelText(/Du er påmeldt/)).toBeTruthy();
    } finally {
      act(() => resetExperienceJoins());
      jest.useRealTimers();
    }
  });

  it("without the invite param the page answers nothing by itself", () => {
    jest.useFakeTimers();
    try {
      render(<ExperienceJoinBar id="e1" />, { wrapper });
      act(() => jest.advanceTimersByTime(1000));
      expect(screen.queryByText("Du er med")).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  // 0464: the host saw Bli med on what they published, and anyone could
  // open the host view.
  describe("an experience the viewer published", () => {
    const publish = () =>
      createExperience({
        title: "Strikkekveld",
        about: "Vi strikker sammen.",
        category: e1.category,
        area: "Grünerløkka",
        meetingPoint: "",
        photos: e1.photos,
        date: "2026-11-20",
        startTime: "18:00",
        duration: "2 timer",
        repeat: "Ukentlig",
        capacity: 6,
        priceNok: 0,
        access: "Alle",
        cancellation: "",
        vibes: [],
        energy: null,
        languages: ["Norsk"],
        included: [],
        steps: [],
        hostName: "Aj Jibril",
      });
    afterEach(() => act(() => resetCreated()));

    it("the page offers Administrer, which opens the host view", () => {
      const id = publish();
      const onOpen = jest.fn();
      renderPage({ exp: experienceById(id)!, onOpen });
      fireEvent.press(screen.getByText("Administrer"));
      expect(onOpen).toHaveBeenCalledWith({ kind: "host", id });
      // Nothing aimed at themselves.
      expect(screen.queryByText(/^Send melding til/)).toBeNull();
      expect(screen.queryByText(/^Blokker/)).toBeNull();
      expect(screen.queryByText("Rapporter opplevelsen")).toBeNull();
    });

    it("the join card says Administrer instead of Bli med", () => {
      const id = publish();
      const onManage = jest.fn();
      render(<ExperienceJoinBar id={id} onManage={onManage} />, { wrapper });
      expect(screen.queryByText("Bli med")).toBeNull();
      fireEvent.press(screen.getByText("Administrer"));
      expect(onManage).toHaveBeenCalled();
    });
  });
});

describe("labels", () => {
  it("duration and language read as in the reference", () => {
    expect(durationLabel({ duration: "1 time" })).toBe("Ca. 1 time");
    expect(durationLabel({ duration: "Hele dagen" })).toBe("Hele dagen");
    expect(languageLabel({ languages: ["Norsk"] })).toBe("Holdes på norsk");
    expect(languageLabel({ languages: ["Norsk", "Engelsk"] })).toBe(
      "Holdes på norsk og engelsk",
    );
  });

  it("what's included reads well when an item holds its own og", () => {
    expect(includedLabel({ included: ["En kopp kaffe", "Litt bakst"] })).toBe(
      "En kopp kaffe og litt bakst",
    );
    expect(includedLabel({ included: ["Inngang", "Kaffe og kake"] })).toBe(
      "Inngang, kaffe og kake",
    );
    expect(
      includedLabel({ included: ["Papir og kull", "Blyanter", "Te og kaffe"] }),
    ).toBe("Papir og kull, blyanter, te og kaffe");
    expect(
      includedLabel({
        included: ["Symaskin til låns", "Tråd og knapper", "Kaffe"],
      }),
    ).toBe("Symaskin til låns, tråd og knapper, og kaffe");
  });
});

describe("experienceMeta", () => {
  it("finds the host by id link, not by name", () => {
    // Phase 19: the experience names its host (`hostId`); a person can
    // host several.
    expect(hostPerson(e1)?.id).toBe("u1");
    expect(experiencesHostedBy("u1").map((e) => e.id)).toContain("e1");
    expect(hostPerson({ hostId: "nope" })).toBeUndefined();
    expect(hostPerson({})).toBeUndefined();
  });

  it("captions with the activity and the meeting point's area (2026-11-09)", () => {
    expect(experienceCaption(e1)).toBe(
      `${interestById(e1.interestId)!.label} · ${areaFor(e1.meetingPoint.coord)}`,
    );
    expect(areaFor([10.758, 59.9227])).toBe("Grünerløkka");
  });

  it("suggests other, non-cancelled experiences", () => {
    const more = moreExperiences(e1);
    expect(more.some((e) => e.id === e1.id)).toBe(false);
    expect(more.every((e) => e.status !== "cancelled")).toBe(true);
    // Full ones last (info walk A4, user 2026-12-26).
    const full = more.map((e) => isFull(e));
    expect(full).toEqual([...full].sort((a, b) => Number(a) - Number(b)));
  });

  it("says when: the next time, or an Arrangement's dates (B1)", () => {
    const now = new Date(2026, 11, 26, 12, 0);
    const plain = nextTimeLabel(e1, now)!;
    expect(plain.title).toMatch(/ · \d{2}\.\d{2}–\d{2}\.\d{2}$/);
    expect(plain.hours).toBeUndefined();
    const event = experiences.find(
      (e) => e.format === "event" && (e.days ?? 1) > 1,
    );
    if (event) {
      const label = nextTimeLabel(event, now)!;
      expect(label.title).toMatch(
        /^\p{L}{3}\. \d{1,2}\..*–\p{L}{3}\. \d{1,2}\. /u,
      );
      expect(label.hours).toMatch(/hver dag$/);
    }
  });

  it("never gives a time that has started, nor one in the past", () => {
    const now = new Date(2026, 11, 26, 12, 0);
    // A one-off whose picked date has gone: nothing ahead.
    const gone = {
      ...e1,
      repeat: "Gjentas ikke" as const,
      firstDate: "2026-12-20",
    };
    expect(nextTimeLabel(gone, now)).toBeNull();
    // Weekly from a past first date: the next week's time, not the first.
    const weekly = {
      ...e1,
      repeat: "Ukentlig" as const,
      firstDate: "2026-12-09",
    };
    const label = nextTimeLabel(weekly, now);
    expect(label?.title).toMatch(/30\. des/);
  });
});

describe("ExperiencePage sections (H4b)", () => {
  it("has every section of the reference, each once", () => {
    renderPage();
    for (const text of [
      "Hva dere skal gjøre",
      ...e1.itinerary.map((s) => s.title),
      "Ledige tider",
      "Se alle tider",
      "Tilgjengelighet",
      "Hvor vi møtes",
      e1.meetingPoint.name,
      e1.meetingPoint.address,
      "Samtalen",
      "Ting å vite",
      "Krav til deltakere",
      "Aktivitetsnivå",
    ]) {
      expect(screen.getAllByText(text)).toHaveLength(1);
    }
    // e1 is free: no refund terms (Add review 2026-12-15, 0791).
    expect(e1.priceNok).toBeUndefined();
    expect(screen.queryByText("Avbestilling")).toBeNull();
  });

  it("help, report and block sit behind one quiet link", () => {
    jest.useFakeTimers();
    try {
      const onNavigate = jest.fn();
      renderPage({ onNavigate });
      // Not on the page itself any more (Airbnb tap-through 2026-11-26).
      expect(screen.queryByText("Rapporter opplevelsen")).toBeNull();
      expect(screen.queryByText(/^Blokker /)).toBeNull();
      fireEvent.press(screen.getByText("Få hjelp eller rapporter"));
      for (const label of [
        "Få hjelp med opplevelsen",
        "Rapporter opplevelsen",
        "Blokker Maria",
      ])
        expect(screen.getByText(label)).toBeTruthy();
      fireEvent.press(screen.getByText("Få hjelp med opplevelsen"));
      act(() => jest.advanceTimersByTime(300));
      expect(onNavigate).toHaveBeenCalledWith("/settings/support?about=e1");
    } finally {
      jest.useRealTimers();
    }
  });

  it("the next time's card shows who is going; later cards do not", () => {
    render(<AvailabilitySection exp={e1} />, { wrapper });
    const cards = screen.getAllByRole("button", { name: /plass/ });
    expect(cards[0]!.props.accessibilityLabel).toMatch(
      new RegExp(`${e1.going} skal$`),
    );
    for (const c of cards.slice(1))
      expect(c.props.accessibilityLabel).not.toMatch(/skal$/);
  });

  it("Velg tidspunkt has a month view that narrows the list to a day", () => {
    const now = new Date();
    const sessions = sessionsFor(e1, now);
    render(
      <SessionSheet
        exp={e1}
        sessions={sessions}
        now={now}
        visible
        initial={null}
        onClose={jest.fn()}
        onPick={jest.fn()}
      />,
      { wrapper },
    );
    expect(screen.getAllByRole("radio")).toHaveLength(sessions.length);
    const first = sessions[0]!.start;
    fireEvent.press(
      screen.getByRole("button", {
        name: new RegExp(`^${first.getDate()}\. .*1 tid$`),
      }),
    );
    expect(screen.getAllByRole("radio")).toHaveLength(1);
  });

  it("a Ting å vite row opens a sheet only when the sheet adds to it", () => {
    renderPage();
    // Aktivitetsnivå and Avbestilling would only repeat the row.
    for (const title of [
      "Krav til deltakere",
      "Aktivitetsnivå",
      "Avbestilling",
    ])
      expect(
        screen.queryByRole("button", { name: new RegExp(`^${title}, `) }),
      ).toBeNull();
    const more = thingsToKnow(e1).filter((k) => k.more);
    for (const k of more)
      expect(
        screen.getByRole("button", { name: `${k.title}, ${k.summary}` }),
      ).toBeTruthy();
  });

  it("things to know come from the creator's choices and the 18+ rule", () => {
    const items = thingsToKnow(e1);
    const krav = items.find((k) => k.key === "krav")!;
    expect(krav.summary).toContain("Fra 18 år");
    // Refund terms only for an experience that costs money (0791).
    expect(items.some((k) => k.key === "avbestilling")).toBe(false);
    const paid = experiences.find((e) => e.priceNok)!;
    const cancel = thingsToKnow(paid).find((k) => k.key === "avbestilling")!;
    expect(cancel.summary).toBe(paid.cancellation);
    expect(cancel.detail[0]?.text).toContain("Verten har valgt");
    const e4 = experienceById("e4")!;
    const a11y = thingsToKnow(e4).find((k) => k.key === "tilgjengelighet")!;
    expect(a11y.summary).toBe("Utendørs møtested");
  });

  it("the join card follows the picked time", () => {
    const now = new Date();
    const later = sessionsFor(e1, now, 8)[2]!;
    const { result } = renderHook(() => useExperienceSession("e1"));
    act(() => result.current[1](later.id));
    render(<ExperienceJoinBar id="e1" />, { wrapper });
    expect(
      screen.getByText(new RegExp(shortSessionLabel(later.start, now))),
    ).toBeTruthy();
    act(() => resetExperienceSessions());
  });

  it("Samtalen joins the experience's chat and opens it", () => {
    const chat = chatForExperience("e2")!;
    expect(chat.member).toBe(false);
    const onNavigate = jest.fn();
    render(
      <ChatSection chat={chatForExperience("e2")} onNavigate={onNavigate} />,
      { wrapper },
    );
    fireEvent.press(screen.getByText("Bli med i samtalen"));
    expect(onNavigate).toHaveBeenCalledWith(`/chat/${chat.id}`);
    expect(screen.getByText("Åpne samtalen")).toBeTruthy();
    act(() => resetJoinedChats());
  });

  it("guests are asked to sign in before joining or messaging the host", () => {
    const guest = renderHook(() => useGuestMode());
    act(() => guest.result.current.setGuest(true));
    try {
      const onNavigate = jest.fn();
      render(
        <ChatSection chat={chatForExperience("e2")} onNavigate={onNavigate} />,
        { wrapper },
      );
      fireEvent.press(screen.getByText("Bli med i samtalen"));
      expect(onNavigate).not.toHaveBeenCalled();
      expect(screen.getByText(/for å bli med i samtalen/)).toBeTruthy();
    } finally {
      act(() => guest.result.current.setGuest(false));
    }
  });

  // One way to message the host (founder 2026-12-25): Om verten's button;
  // the «Har du spørsmål?» row under Hvor vi møtes is gone.
  it("messages the host only from Om verten", () => {
    renderPage();
    expect(screen.queryByText("Har du spørsmål?")).toBeNull();
    expect(screen.getAllByText(/^Send melding til /)).toHaveLength(1);
  });
});
