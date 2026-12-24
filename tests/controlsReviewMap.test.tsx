// Controls review 2026-12-24, map items: what each fix promises, pinned.
import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";

import { Calendar, dayLabel } from "@/components/Calendar";
import { RangeSlider } from "@/components/RangeSlider";
import { pickedMeta } from "@/components/map/MapFilterSheet";
import { emptyRemovals, MapEmptyCard } from "@/components/map/MapStateCard";
import { stepSnap, SNAP_NAMES } from "@/components/map/sheetA11y";
import { isCameraOnMe } from "@/components/map/services/cameraOnMe";
import {
  DEFAULT_FILTERS,
  type MapFilters,
} from "@/components/map/services/mapFilters";
import { countResults } from "@/components/map/services/mapFixtureAdapter";
import { searchFixtures } from "@/components/map/services/mapSearch";
import { DURATION_STEPS, places } from "@/fixtures";

describe("Filtre (items 19, 32)", () => {
  it("a folded row says how many of its options are on", () => {
    expect(pickedMeta(0)).toBeUndefined();
    expect(pickedMeta(3)).toBe("3 valgt");
  });

  it("Varighet's last stop reads «Alle» (no limit)", () => {
    expect(DURATION_STEPS[DURATION_STEPS.length - 1]!.label).toBe("Alle");
  });
});

describe("Lagret follows search and filters (item 18)", () => {
  it("the footer count narrows within the saved items", () => {
    const savedIds = places.slice(0, 3).map((p) => `place:${p.id}`);
    const base = { mode: "saved" as const, allPlaces: places, savedIds };
    expect(countResults({ ...base, query: "", filters: DEFAULT_FILTERS })).toBe(
      3,
    );
    expect(
      countResults({
        ...base,
        query: "finnes-ikke-noe-sted",
        filters: DEFAULT_FILTERS,
      }),
    ).toBe(0);
  });
});

describe("Empty map card (item 34)", () => {
  const filters: MapFilters = {
    ...DEFAULT_FILTERS,
    openNowOnly: true,
    hasSpots: true,
    ratingSort: "best",
  };

  it("offers the search first, then the filters, never the sort", () => {
    const r = emptyRemovals(filters, "kaffe");
    expect(r.map((x) => x.label)).toEqual([
      "Fjern søket",
      "Fjern «Ledige plasser»",
      "Fjern «Åpent nå»",
    ]);
    expect(
      emptyRemovals({ ...DEFAULT_FILTERS, ratingSort: "best" }, ""),
    ).toEqual([]);
  });

  it("a removal takes away only that filter; Nullstill stays second", () => {
    const onApply = jest.fn<(f: MapFilters) => void>();
    const onClear = jest.fn();
    const onReset = jest.fn();
    render(
      <MapEmptyCard
        mode="explore"
        message="Ingenting her."
        onReset={onReset}
        filters={filters}
        query="kaffe"
        onApplyFilters={onApply}
        onClearQuery={onClear}
      />,
    );
    fireEvent.press(screen.getByRole("button", { name: "Fjern «Åpent nå»" }));
    expect(onApply).toHaveBeenCalledWith({ ...filters, openNowOnly: false });
    fireEvent.press(screen.getByRole("button", { name: "Fjern søket" }));
    expect(onClear).toHaveBeenCalled();
    fireEvent.press(screen.getByRole("button", { name: "Nullstill" }));
    expect(onReset).toHaveBeenCalled();
  });

  it("an empty Lagret with nothing saved keeps its own copy", () => {
    render(
      <MapEmptyCard
        mode="saved"
        message=""
        onReset={() => {}}
        filters={filters}
      />,
    );
    expect(screen.getByText("Ingenting lagret – ennå")).toBeTruthy();
  });

  it("a Lagret hidden by filters offers the removals", () => {
    render(
      <MapEmptyCard
        mode="saved"
        message="Ingen av de lagrede passer søket eller filtrene."
        onReset={() => {}}
        filters={filters}
        hiddenBySearch
      />,
    );
    expect(
      screen.getByRole("button", { name: "Fjern «Ledige plasser»" }),
    ).toBeTruthy();
  });
});

describe("Søk (items 23, 40)", () => {
  it("each place and experience row says how far away it is", () => {
    const r = searchFixtures("klatring");
    for (const row of [...r.places, ...r.experiences])
      expect(row.subtitle).toMatch(/ · [\d,]+ k?m( · |$)/);
  });

  it("every matching group can be listed, not only the first five", () => {
    const folded = searchFixtures("oslo");
    expect(folded.groupsTotal).toBeGreaterThan(5);
    expect(folded.groups).toHaveLength(5);
    const all = searchFixtures("oslo", { allGroups: true });
    expect(all.groups).toHaveLength(folded.groupsTotal);
  });
});

describe("Posisjon (item 35)", () => {
  const me: [number, number] = [10.759, 59.923];
  it("is on the person only while the camera rests near the fix", () => {
    expect(isCameraOnMe([10.7591, 59.9231], [me])).toBe(true);
    expect(isCameraOnMe([10.77, 59.93], [me])).toBe(false);
    expect(isCameraOnMe([10.759, 59.923], [null, null])).toBe(false);
  });
});

describe("Sheet handle (item 123)", () => {
  it("steps one snap at a time and names each snap", () => {
    expect(stepSnap(0, "increment")).toBe(1);
    expect(stepSnap(1, "increment")).toBe(2);
    expect(stepSnap(2, "increment")).toBe(2);
    expect(stepSnap(2, "decrement")).toBe(1);
    expect(stepSnap(-1, "decrement")).toBe(0);
    expect(SNAP_NAMES).toEqual(["liten", "halv", "full"]);
  });
});

describe("Price slider (item 121)", () => {
  it("each thumb is a focusable adjustable control with a spoken value", () => {
    const onChange = jest.fn<(lo: number, hi: number) => void>();
    render(
      <RangeSlider
        min={0}
        max={1000}
        step={10}
        low={200}
        high={800}
        formatValue={(v) => `kr ${v}`}
        onChange={onChange}
      />,
    );
    const low = screen.getByLabelText("Minstepris");
    expect(low.props.accessible).toBe(true);
    expect(low.props.accessibilityValue.text).toBe("kr 200");
    fireEvent(low, "accessibilityAction", {
      nativeEvent: { actionName: "increment" },
    });
    expect(onChange).toHaveBeenCalledWith(210, 800);
    expect(
      screen.getByLabelText("Makspris").props.accessibilityValue.text,
    ).toBe("kr 800");
  });
});

describe("Calendar (item 122)", () => {
  it("names the day in full and its part in the range", () => {
    // 15 December 2026 is a Tuesday.
    expect(dayLabel(2026, 11, 15)).toBe("tirsdag 15. desember");
    expect(dayLabel(2026, 11, 15, { start: true })).toBe(
      "tirsdag 15. desember, startdato",
    );
    expect(dayLabel(2026, 11, 16, { inRange: true })).toBe(
      "onsdag 16. desember, i valgt periode",
    );
    expect(dayLabel(2026, 11, 17, { end: true })).toBe(
      "torsdag 17. desember, sluttdato",
    );
  });

  it("the day cells carry those names", () => {
    render(
      <Calendar start={null} end={null} onChange={() => {}} monthCount={1} />,
    );
    const now = new Date();
    const label = dayLabel(now.getFullYear(), now.getMonth(), now.getDate());
    expect(screen.getByLabelText(label)).toBeTruthy();
  });
});
