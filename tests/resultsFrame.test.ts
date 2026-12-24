import { describe, expect, it } from "@jest/globals";

import {
  RESULTS_IN_VIEW,
  countInView,
  needsResultsFrame,
  resultsCamera,
} from "@/components/map/services/bounds";

// rnmapbox's visible bounds: [[east, north], [west, south]].
const VIEW: [[number, number], [number, number]] = [
  [10.8, 60.0],
  [10.7, 59.9],
];
const NO_INSET = { top: 0, bottom: 0, left: 0, right: 0 };

describe("countInView", () => {
  it("counts the coordinates inside the bounds", () => {
    const coords: [number, number][] = [
      [10.75, 59.95],
      [10.71, 59.91],
      [10.9, 59.95], // east of the view
      [10.75, 60.1], // north of the view
    ];
    expect(countInView(coords, VIEW, NO_INSET)).toBe(2);
  });

  it("leaves out the parts the controls cover", () => {
    // Near the top edge: under the search bar once a quarter is covered.
    const coords: [number, number][] = [[10.75, 59.99]];
    expect(countInView(coords, VIEW, NO_INSET)).toBe(1);
    expect(countInView(coords, VIEW, { ...NO_INSET, top: 0.25 })).toBe(0);
  });
});

describe("needsResultsFrame", () => {
  it("frames when fewer than RESULTS_IN_VIEW results are in view", () => {
    expect(RESULTS_IN_VIEW).toBe(3);
    expect(needsResultsFrame(1, 13)).toBe(true);
    expect(needsResultsFrame(3, 13)).toBe(false);
    expect(needsResultsFrame(40, 428)).toBe(false);
  });

  it("needs no more in view than there are results", () => {
    expect(needsResultsFrame(1, 1)).toBe(false);
    expect(needsResultsFrame(1, 2)).toBe(true);
    expect(needsResultsFrame(2, 2)).toBe(false);
    expect(needsResultsFrame(0, 0)).toBe(false);
  });

  it("wants every result of a submitted search, and always moves to a new area", () => {
    expect(needsResultsFrame(3, 26, "all")).toBe(true);
    expect(needsResultsFrame(26, 26, "all")).toBe(false);
    expect(needsResultsFrame(40, 428, "here")).toBe(true);
  });
});

describe("resultsCamera", () => {
  const view = { width: 360, height: 800 };
  const padding = { top: 190, right: 48, bottom: 140, left: 48 };
  const origin: [number, number] = [10.75, 59.92];

  // Pins that draw from any level.
  const shown = (coords: [number, number][]) =>
    coords.map((coord) => ({ coord, minLevel: 4 }));
  const oslo: [number, number][] = [
    [10.752, 59.921],
    [10.755, 59.918],
    [10.748, 59.924],
  ];

  it("centres on the person and zooms out to far results", () => {
    const near = shown([[10.76, 59.925]]);
    const far = shown([[10.2, 59.7]]); // across the county
    const a = resultsCamera(origin, near, view, padding);
    const b = resultsCamera(origin, far, view, padding);
    expect(a.center).toEqual(origin);
    expect(b.zoom).toBeLessThan(a.zoom);
    expect(b.zoom).toBeGreaterThanOrEqual(8);
  });

  it("frames the nearest few, not one far result", () => {
    const withFar = shown([...oslo, [10.2, 59.7]]);
    expect(resultsCamera(origin, withFar, view, padding).zoom).toBe(
      resultsCamera(origin, shown(oslo), view, padding).zoom,
    );
  });

  it("shows every result of a submitted search, the far one too", () => {
    // "Vis alle N på kartet" (walk 2026-12-24 showed 3 of 26 zoomed in).
    const withFar = shown([...oslo, [10.45, 59.8]]); // Asker
    const few = resultsCamera(origin, withFar, view, padding, true);
    const all = resultsCamera(origin, withFar, view, padding, true, "all");
    expect(all.drawn).toBe(4);
    expect(all.zoom).toBeLessThan(few.zoom);
  });

  it("stays at street level when three already draw there", () => {
    expect(resultsCamera(origin, shown(oslo), view, padding).zoom).toBe(14);
  });

  it("counts only pins with room at that zoom, unless a search draws dots", () => {
    // Close together: at street level only one has room; the other two draw
    // from 15. Two more, about 2.8 km east and west, draw from 9 and first
    // fit the padded view at 10.5.
    const crowded = [
      { coord: oslo[0]!, minLevel: 4 },
      { coord: oslo[1]!, minLevel: 15 },
      { coord: oslo[2]!, minLevel: 15 },
      { coord: [10.8, 59.93] as [number, number], minLevel: 9 },
      { coord: [10.7, 59.91] as [number, number], minLevel: 9 },
    ];
    expect(resultsCamera(origin, crowded, view, padding).zoom).toBe(10.5);
    // A search draws the hidden two as dots: street level is enough.
    expect(resultsCamera(origin, crowded, view, padding, true).zoom).toBe(14);
  });

  it("takes the closest zoom that draws the most when three never draw", () => {
    // Two share a spot and only one of them ever draws; a third is far out.
    const stacked = [
      { coord: oslo[0]!, minLevel: 4 },
      { coord: oslo[0]!, minLevel: 18 },
      { coord: oslo[1]!, minLevel: 4 },
      { coord: [10.45, 59.8] as [number, number], minLevel: 4 }, // Asker
    ];
    const cam = resultsCamera(origin, stacked, view, padding);
    // Two draw at street level; the far one would need the county for three.
    expect(cam.drawn).toBe(3);
    const near = stacked.slice(0, 3);
    const nearCam = resultsCamera(origin, near, view, padding);
    expect(nearCam).toEqual({ center: origin, zoom: 14, drawn: 2 });
  });

  it("lands on whole reveal levels", () => {
    const z = resultsCamera(origin, shown([[10.5, 59.8]]), view, padding).zoom;
    expect(z * 2).toBe(Math.round(z * 2));
  });
});
